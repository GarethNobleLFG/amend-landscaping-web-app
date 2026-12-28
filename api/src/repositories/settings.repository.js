const Setting = require('../models/settings.model');

const findByName = async (name) => {
    return await Setting.findOne({
        where: { name },
    });
};

const updateByName = async (name, updateData) => {
    const setting = await Setting.findOne({
        where: { name },
    });
    if (!setting) return null;
    return await setting.update(updateData);
};

module.exports = {
    findByName,
    updateByName,
};