// validate phone number with rules
//	- only digits are allowed
//	- min 1 digit is required
export const phoneRegex = /^\d+$/

// remove provided special characters from string (used by createSlug application function)
export const removeCharsSlugRegex = /[*~()'"!:]/g
