const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Setting = sequelize.define('Setting', {
    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    value: {
        type: DataTypes.STRING(255),
        allowNull: false
    }
}, {
    tableName: 'settings',
    timestamps: true,
    underscored: true
});

module.exports = Setting;