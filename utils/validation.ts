export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export const validateMaterial = (data: { name?: string; spec?: string; unit?: string }): ValidationResult => {
  const errors: string[] = [];
  if (!data.name?.trim()) errors.push('자재명은 필수입니다');
  if (!data.spec?.trim()) errors.push('규격은 필수입니다');
  if (!data.unit?.trim()) errors.push('단위는 필수입니다');
  return { isValid: errors.length === 0, errors };
};
