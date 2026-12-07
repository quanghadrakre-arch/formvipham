import type { FC } from 'react';

const WalletIcon: FC = () => {
    return (
        <svg viewBox='0 0 24 24' className='h-6 w-6 shrink-0' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <rect x='3' y='6' width='18' height='13' rx='3' />
            <path d='M3 10h18' />
            <circle cx='17' cy='14.5' r='1' />
        </svg>
    );
};

export default WalletIcon;
