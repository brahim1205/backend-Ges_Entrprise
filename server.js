require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// Middleware de sécurité et logging
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
const { swaggerUi, specs } = require('./src/config/swagger');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Payroll Management API' });
});

// Routes des modules
app.use('/auth', require('./src/routes/auth'));
app.use('/', require('./src/routes/superAdmin'));
app.use('/', require('./src/routes/admin'));
app.use('/', require('./src/routes/caissier'));
app.use('/', require('./src/routes/employee'));
app.use('/webhooks', require('./src/routes/webhooks'));
app.use('/integrations', require('./src/routes/integrations'));

// TODO: Ajouter les autres routes des modules

const PORT = process.env.PORT || 3000;

// Middleware de gestion d'erreurs (doit être le dernier)
app.use(require('./src/middlewares/errorHandler'));

// Export pour les tests
module.exports = app;

// Démarrage du serveur seulement si ce fichier est exécuté directement
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}