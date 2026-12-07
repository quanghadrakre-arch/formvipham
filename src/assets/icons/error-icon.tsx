import type { FC } from 'react';

const ErrorIcon: FC = () => {
    return (
        <svg viewBox='0 0 24 24' className='h-4 w-4' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='12' cy='12' r='9' />
            <path d='M12 7v6' />
            <path d='M12 16.5v.01' />
        </svg>
    );
};

export default ErrorIcon;
