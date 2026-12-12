

export const allowRoles = (roles = []) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Forbidden. You do not have permission to access this resource.'
      });
    }

    next();
  };
};

// Shortcuts (optional but clean)
export const isAdmin = allowRoles(['ADMIN']);
export const isOwner = allowRoles(['OWNER']);
export const isEngineer = allowRoles(['ENGINEER']);
export const isFarmer = allowRoles(['FARMER']);

// Combined roles examples
export const isAdminOrOwner = allowRoles(['ADMIN', 'OWNER']);
export const isOwnerOrEngineer = allowRoles(['OWNER', 'ENGINEER']);
export const isAdminOrOwnerOrEngineer = allowRoles(['OWNER', 'ENGINEER','ADMIN']);

