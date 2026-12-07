import type { FC } from 'react';

const EyeIcon: FC = () => {
    return (
        <svg viewBox='0 0 24 24' className='h-6 w-6' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' />
            <circle cx='12' cy='12' r='3' />
        </svg>
    );
};

export default EyeIcon;
