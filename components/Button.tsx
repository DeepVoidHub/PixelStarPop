import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  ...props
}) => {
  // Retro arcade-style button with pixel art aesthetic
  const baseStyles = `
    relative overflow-hidden font-bold transition-all duration-100 
    active:translate-y-1 active:shadow-none
    flex items-center justify-center gap-2 
    disabled:opacity-50 disabled:cursor-not-allowed
    border-4 uppercase tracking-wider
    retro-font
  `;

  // Retro color schemes with beveled 3D effect
  const variants = {
    primary: `
      bg-[#4444AA] text-white
      border-[#6666CC] border-r-[#222266] border-b-[#222266]
      hover:bg-[#5555BB]
      shadow-[4px_4px_0_#000000]
    `,
    secondary: `
      bg-[#444466] text-[#AAAAAA]
      border-[#666688] border-r-[#222233] border-b-[#222233]
      hover:bg-[#555577] hover:text-white
      shadow-[4px_4px_0_#000000]
    `,
    danger: `
      bg-[#AA2222] text-white
      border-[#CC4444] border-r-[#661111] border-b-[#661111]
      hover:bg-[#BB3333]
      shadow-[4px_4px_0_#000000]
    `,
  };

  const sizes = {
    sm: "px-3 py-1.5 text-[10px]",
    md: "px-6 py-2.5 text-xs",
    lg: "px-8 py-3.5 text-sm",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {icon && <span className="opacity-90">{icon}</span>}
      <span className="relative z-10">{children}</span>
    </button>
  );
};

export default Button;