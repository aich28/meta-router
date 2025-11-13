const express = require('express');
const multer = require('multer');
const { OpenAI } = require('openai');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' });
const PORT = process.env.PORT || 3000;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use(express.json());
app.use(express.static('public'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Meta-Router MVP funcionando' });
});

app.post('/api/assist', upload.single('file'), async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query requerido' });
    }

    let fileContent = '';
    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (ext === '.txt' || ext === '.md' || ext === '.csv') {
        fileContent = fs.readFileSync(req.file.path, 'utf-8');
      }
    }

    const fullPrompt = fileContent 
      ? `${query}\n\nArchivo procesado:\n${fileContent.substring(0, 2000)}`
      : query;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: fullPrompt }],
      max_tokens: 1000
    });

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.json({
      provider: 'OpenAI GPT-4o Mini',
      response: response.choices[0].message.content
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
