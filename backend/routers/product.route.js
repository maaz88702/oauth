const router = require('express').Router();
const { product_post, product_get, delete_product } = require('../controller/product.controller');

const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, uploadsDir);
        },
        filename: (req, file, cb) => {
            cb(null, Date.now() + '-' + file.originalname);
        }
    })
});

// Change GET to POST
router.post('/', upload.array('images', 10), product_post);
router.get('/', product_get);
router.delete('/:id', delete_product);

module.exports = router;
