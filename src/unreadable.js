// The file could not be opened as a picture. A person has to look at it.
const photo = $('Seen before?').first().json;
return [{ json: {
  Status: 'NEEDS REVIEW', Date: '', Merchant: '', Amount: '', Currency: '', Tax: '', Type: '', 'Receipt no.': '',
  'Why it needs review': 'The file could not be opened as a picture', File: photo.file_name,
  Added: new Date().toISOString().slice(0, 16).replace('T', ' '), 'Photo ID': photo.photo_id,
} }];
