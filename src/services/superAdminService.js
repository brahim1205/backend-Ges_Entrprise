const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');

class SuperAdminService {
  async createCompany(data) {
    const { name, settings, currency } = data;

    const company = await prisma.company.create({
      data: {
        name,
        settings: settings || {},
        currency: currency || 'EUR',
      },
    });

    return company;
  }

  async getCompanies() {
    return await prisma.company.findMany({
      include: {
        _count: {
          select: { users: true, employees: true },
        },
      },
    });
  }

  async getCompanyById(id) {
    const company = await prisma.company.findUnique({
      where: { id: parseInt(id) },
      include: {
        users: {
          select: { id: true, email: true, role: true, status: true },
        },
        _count: {
          select: { employees: true },
        },
      },
    });

    if (!company) {
      throw new Error('Company not found');
    }

    return company;
  }

  async updateCompany(id, data) {
    const { name, settings, currency } = data;

    const company = await prisma.company.update({
      where: { id: parseInt(id) },
      data: {
        name,
        settings,
        currency,
      },
    });

    return company;
  }

  async deleteCompany(id) {
    // Vérifier si la company a des utilisateurs actifs
    const userCount = await prisma.user.count({
      where: { companyId: parseInt(id) },
    });

    if (userCount > 0) {
      throw new Error('Cannot delete company with active users');
    }

    await prisma.company.delete({
      where: { id: parseInt(id) },
    });

    return { message: 'Company deleted successfully' };
  }

  async createUserForCompany(companyId, data) {
    const { email, password, role } = data;

    if (!['ADMIN', 'CAISSIER'].includes(role)) {
      throw new Error('Invalid role for company user');
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new Error('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        companyId: parseInt(companyId),
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        company: { select: { id: true, name: true } },
      },
    });

    return user;
  }

  async getLogs(filters = {}) {
    const { companyId, userId, action, limit = 100, offset = 0 } = filters;

    const where = {};
    if (companyId) where.companyId = parseInt(companyId);
    if (userId) where.userId = parseInt(userId);
    if (action) where.action = action;

    const logs = await prisma.log.findMany({
      where,
      include: {
        user: { select: { email: true } },
        company: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.log.count({ where });

    return { logs, total, limit: parseInt(limit), offset: parseInt(offset) };
  }

  async uploadFile(file) {
    // Simulation d'upload - en vrai, utiliser S3 ou stockage local
    const fileUrl = `https://storage.example.com/${file.filename}`;

    return {
      filename: file.originalname,
      url: fileUrl,
      size: file.size,
    };
  }
}

module.exports = new SuperAdminService();