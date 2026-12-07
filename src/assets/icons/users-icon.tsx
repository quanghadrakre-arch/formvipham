import type { FC } from 'react';

const UsersIcon: FC = () => {
    return (
        <svg viewBox='0 0 24 24' className='h-6 w-6 shrink-0' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <circle cx='9' cy='9' r='3' />
            <circle cx='17' cy='10' r='2.5' />
            <path d='M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5' />
            <path d='M15 15.7c3 0 5 1.6 5 4.3' />
        </svg>
    );
};

export default UsersIcon;
