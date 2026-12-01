'use strict';

/**
 * Wrapper async pour eviter les try/catch repetitifs dans les controllers.
 * Les rejets de promesse sont transmis a errorMiddleware.
 * @param {(req: any, res: any) => Promise<any>} fn
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
