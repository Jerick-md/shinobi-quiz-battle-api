'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      questionId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
      },
      questionSetId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      position: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      options: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: true,
      },
      correctIndex: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      timeLimit: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: 'Question',
      timestamps: false,
    }
  );
