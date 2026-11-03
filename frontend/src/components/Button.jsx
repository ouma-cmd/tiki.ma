import React from 'react';

/**
 * Bouton réutilisable avec variantes
 */
export const Button = ({
  variant = 'primary',
  fullWidth = false,
  children,
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) => {
  const variantClass = variant === 'outline' ? 'bt o' : variant === 'dark' ? 'bt d' : 'bt';
  const widthClass = fullWidth ? 'w' : '';

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${variantClass} ${widthClass} ${className}`.trim()}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
