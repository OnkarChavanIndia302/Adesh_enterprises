const mongoose = require('mongoose');

const photoItemSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, default: '' },
  caption: { type: String, default: '' },
  stage: {
    type: String,
    enum: ['Before', 'During', 'After', 'Showcase', 'Cover', 'Progress'],
    default: 'Showcase'
  }
}, { _id: false });

const projectGallerySchema = new mongoose.Schema({
  mysqlProjectId: { type: Number, required: true, unique: true, index: true },
  projectName: { type: String, required: true },
  location: { type: String, required: true },
  workType: { type: String, required: true },
  photos: [photoItemSchema],
  beforePhoto: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' }
  },
  afterPhoto: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' }
  },
  architecturalTags: [{ type: String }],
  materialsUsed: [{ type: String }],
  clientTestimonial: { type: String, default: '' },
  highlights: [{ type: String }]
}, { timestamps: true, collection: 'project_gallery' });

module.exports = mongoose.model('ProjectGallery', projectGallerySchema);
