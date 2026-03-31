const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const upload = require('../middleware/upload');
const { uploadFile } = require('../controllers/uploadController');

router.post('/', authGuard, upload.single('file'), uploadFile);

module.exports = router;
