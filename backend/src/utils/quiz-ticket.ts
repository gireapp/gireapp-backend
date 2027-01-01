import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { JWT_ISSUER, JWT_SECRET } from '../config/env';

/**
 * Its own audience, so a quiz ticket can never be replayed as a session token:
 * session verification only accepts the frontend audience.
 */
const TICKET_AUDIENCE = 'gireapp-quiz-attempt';

/**
 * Slack after the time limit for the automatic submit to arrive. Long enough to
 * outlast a dropped mobile connection: the quiz screen locks the answers at zero
 * and keeps resending them, so the slack is not extra time to answer.
 */
export const SUBMIT_GRACE_SEC = 5 * 60;

const SECONDS_PER_MINUTE = 60;
const MS_PER_SECOND = 1000;

export type QuizTicket = {
  quizId: string;
  userId: string;
  /** Server clock, in milliseconds — becomes the attempt's `startedAt`. */
  startedAt: Date;
  /** Fingerprint of the questions handed out, from `fingerprintQuestions`. */
  questionSet: string;
};

export type TicketCheck =
  | { status: 'valid'; ticket: QuizTicket }
  | { status: 'expired' }
  | { status: 'invalid' };

/**
 * Editing a quiz's questions gives them new ids, so equal fingerprints mean the
 * learner is being graded on the questions they were shown.
 */
export function fingerprintQuestions(questions: { id: string }[]): string {
  const ids = questions.map(({ id }) => id).sort();
  return createHash('sha256').update(ids.join()).digest('base64url');
}

/**
 * Signs a start ticket. The start time lives inside the signature, so a client
 * cannot claim to have started later to buy itself more time, and the expiry
 * enforces the time limit against the server's clock.
 *
 * Milliseconds, not the second-precision `iat`: `startedAt` is part of a
 * unique key, and two Starts in the same second must not collide.
 */
export function issueQuizTicket(
  { quizId, userId, questionSet }: Omit<QuizTicket, 'startedAt'>,
  timeLimitMin: number,
  now: Date = new Date()
): { ticket: string; expiresAt: Date } {
  const limitSec = timeLimitMin * SECONDS_PER_MINUTE;
  const ticket = jwt.sign({ quizId, questionSet, startedAtMs: now.getTime() }, JWT_SECRET, {
    subject: userId,
    issuer: JWT_ISSUER,
    audience: TICKET_AUDIENCE,
    expiresIn: limitSec + SUBMIT_GRACE_SEC,
  });

  return { ticket, expiresAt: new Date(now.getTime() + limitSec * MS_PER_SECOND) };
}

export function verifyQuizTicket(ticket: string): TicketCheck {
  try {
    const claims = jwt.verify(ticket, JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: TICKET_AUDIENCE,
    });

    if (
      typeof claims !== 'object' ||
      typeof claims.quizId !== 'string' ||
      typeof claims.questionSet !== 'string' ||
      typeof claims.startedAtMs !== 'number' ||
      typeof claims.sub !== 'string'
    ) {
      return { status: 'invalid' };
    }

    return {
      status: 'valid',
      ticket: {
        quizId: claims.quizId,
        userId: claims.sub,
        startedAt: new Date(claims.startedAtMs),
        questionSet: claims.questionSet,
      },
    };
  } catch (error) {
    return { status: error instanceof jwt.TokenExpiredError ? 'expired' : 'invalid' };
  }
}
