const validateRequiredFields = (fields) => {
    return (req, res, next) => {
  
      const missingFields = [];
  
      fields.forEach((field) => {
        if (!req.body[field]) {
          missingFields.push(field);
        }
      });
  
      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Missing required fields: ${missingFields.join(', ')}`
        });
      }
  
      next();
    };
  };
  
  module.exports = validateRequiredFields;