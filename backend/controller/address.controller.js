const Address = require('../models/Address.model');

const address_post = async (req, res) => {
  try {
    const { userID, city, postalCode, province, streetAddress } = req.body;

    if (!userID || !city || !postalCode || !streetAddress) {
      return res.status(400).json({ message: 'userID, city, postalCode and streetAddress are required' });
    }

    const newAddress = await Address.create({ userID, city, postalCode, province, streetAddress });

    return res.status(201).json({ data: newAddress, message: 'Address added successfully' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const address_get = async (req, res) => {
  try {
    const data = await Address.find().populate('userID');
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { address_post, address_get };
