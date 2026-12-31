// The AI service did not answer after several tries. Leave a visible row; the same photo may be sent again.
const photo = $('Seen before?').first().json;
return [{ json: {
  Status: 'SEND AGAIN', Date: '', Merchant: '', Amount: '', Currency: '', Tax: '', Type: '', 'Receipt no.': '',
  'Why it needs review': 'The AI service could not be reached. Please send this photo again', File: photo.file_name,
  Added: new Date().toISOString().slice(0, 16).replace('T', ' '), 'Photo ID': photo.photo_id,
} }];
