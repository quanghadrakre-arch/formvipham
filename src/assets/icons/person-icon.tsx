import type { FC } from 'react';

const PersonIcon: FC = () => {
    return (
        <svg viewBox='0 0 24 24' className='h-6 w-6 shrink-0' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='12' cy='8' r='4' />
            <path d='M4 21c0-4 3.6-6 8-6s8 2 8 6' />
        </svg>
    );
};

export default PersonIcon;
