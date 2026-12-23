export const getInitials = (name = "") => name.trim().split(/\s+/).map(word => word[0] || "").join("").toUpperCase().slice(0, 2) || "?";
