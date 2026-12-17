import User from '../models/User.js';
import Problem from '../models/Problem.js';
import Contest from '../models/Contest.js';
import Submission from '../models/Submission.js';
import logger from '../utils/logger.js';

/**
 * Non-destructive startup migrations to preserve all existing users, problems, contests, and submissions
 * while upgrading schemas to the new role, category, and contest models.
 */
export async function runDataMigrations() {
  try {
    const [userRes, probRes, contestRes, subRes] = await Promise.all([
      User.updateMany({ role: 'player' }, { $set: { role: 'student' } }),
      Problem.updateMany(
        { reviewStatus: { $exists: false } },
        { $set: { reviewStatus: 'approved' } }
      ),
      Contest.updateMany(
        { isDeleted: { $exists: false } },
        { $set: { isDeleted: false, visibility: 'private' } }
      ),
      Submission.updateMany(
        { mode: { $exists: false } },
        { $set: { mode: 'match' } }
      ),
    ]);

    const totalModified =
      (userRes.modifiedCount || 0) +
      (probRes.modifiedCount || 0) +
      (contestRes.modifiedCount || 0) +
      (subRes.modifiedCount || 0);

    if (totalModified > 0) {
      logger.info(
        {
          usersMigrated: userRes.modifiedCount || 0,
          problemsMigrated: probRes.modifiedCount || 0,
          contestsMigrated: contestRes.modifiedCount || 0,
          submissionsMigrated: subRes.modifiedCount || 0,
        },
        'Completed non-destructive schema migrations'
      );
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Schema migration check skipped');
  }
}
