// services/updateNotificationService.js
let hasNewUpdate = false;

export const setHasNewUpdate = (value) => {
  hasNewUpdate = value;
};

export const getHasNewUpdate = () => {
  return hasNewUpdate;
};
