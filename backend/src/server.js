require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Servidor de Mi Raquelita corriendo en http://localhost:${PORT}`);
});