const settingRepo = require('../repositories/settings.repository');

const PRIMARY_COLOR_SETTING_NAME = 'primary_color';

const getPrimaryColorSetting = async () => {
    return await settingRepo.findByName(PRIMARY_COLOR_SETTING_NAME);
};

const updatePrimaryColorSetting = async (value, description) => {
    const updateData = { value };
    if (description !== undefined) {
        updateData.description = description === '' ? null : description;
    }

    return await settingRepo.updateByName(PRIMARY_COLOR_SETTING_NAME, updateData);
};

module.exports = {
    getPrimaryColorSetting,
    updatePrimaryColorSetting,
};
