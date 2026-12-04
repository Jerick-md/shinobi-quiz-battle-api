'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('GameSession', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn('GameSession', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE "GameSession"
      SET "status" = 'RUNNING',
          "current_position" = 1,
          "question_started_at" = CURRENT_TIMESTAMP
      WHERE "status" = 'ACTIVE'
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      UPDATE "GameSession"
      SET "status" = 'ACTIVE'
      WHERE "status" = 'RUNNING'
    `);
    await queryInterface.removeColumn('GameSession', 'question_started_at');
    await queryInterface.removeColumn('GameSession', 'current_position');
  },
};
