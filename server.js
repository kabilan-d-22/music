require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Connect MongoDB Atlas
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error(err));

// Song schema
const SongSchema = new mongoose.Schema({
  name: String,
  driveFileId: String,
  tags: [String]
});
const Song = mongoose.model('Song', SongSchema);

// Add song
app.post('/songs', async (req, res) => {
  const { name, driveFileId, tags } = req.body;
  if (!name || !driveFileId) return res.status(400).send('Name and driveFileId required');
  const song = new Song({ name, driveFileId, tags });
  await song.save();
  res.json(song);
});

// Update song
app.put('/songs/:id', async (req, res) => {
  const { id } = req.params;
  const { name, driveFileId, tags } = req.body;
  const song = await Song.findByIdAndUpdate(id, { name, driveFileId, tags }, { new: true });
  res.json(song);
});

// Get songs (search multiple terms)
app.get('/songs', async (req, res) => {
  const { search } = req.query;
  let query = {};
  if (search) {
    const terms = search.split(',').map(t => t.trim()).filter(Boolean);
    query = {
      $or: terms.map(term => ({
        $or: [
          { name: { $regex: term, $options: 'i' } },
          { tags: { $regex: term, $options: 'i' } }
        ]
      }))
    };
  }
  const songs = await Song.find(query);
  res.json(songs);
});

// Delete song
app.delete('/songs/:id', async (req,res)=>{
  await Song.findByIdAndDelete(req.params.id);
  res.send({success:true});
});

// Distinct tags for drawer
app.get('/tags', async (req, res) => {
  try {
    const tags = await Song.distinct('tags');
    res.json(tags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=>console.log(`Server running on port ${PORT}`));
