// Validates req.body against a zod schema. On success req.body is replaced
// with the cleaned data, so controllers only ever see known, trimmed fields.
export const validateBody = schema => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const message = result.error.issues[0]?.message || 'Invalid input';
    return res.status(400).json({ message });
  }

  req.body = result.data;
  next();
};

export const validateIdParams =
  (...names) =>
  (req, res, next) => {
    for (const name of names) {
      if (!/^[a-f\d]{24}$/i.test(req.params[name] ?? '')) {
        return res.status(400).json({ message: 'Invalid ID format' });
      }
    }
    next();
  };
