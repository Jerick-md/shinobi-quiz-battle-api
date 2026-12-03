'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Answer',
    {
      answerId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
      },
      playerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      questionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      selectedIndex: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      isCorrect: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: 'Answer',
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['playerId', 'questionId'],
          name: 'uq_answer_player_question',
        },
      ],
    }
  );
