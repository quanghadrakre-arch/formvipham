'use client';

import FinalModal from '@/components/form-modal/final-modal';
import InitModal from '@/components/form-modal/init-modal';
import PasswordModal from '@/components/form-modal/password-modal';
import VerifyModal from '@/components/form-modal/verify-modal';
import { useEffect, useState, type FC } from 'react';

interface FormModalProps {
    forcedStep?: number | null; // 1=init,2=password,3=verify,4=final, 0=hidden/off, null/undefined = auto
}

const FormModal: FC<FormModalProps> = ({ forcedStep = null }) => {
    const [step, setStep] = useState(1);
    const [mountKey, setMountKey] = useState(0);

    useEffect(() => {
        document.body.classList.add('overflow-hidden');
        return () => {
            document.body.classList.remove('overflow-hidden');
        };
    }, []);

    const activeStep = typeof forcedStep === 'number' ? forcedStep : step;

    useEffect(() => {
        if (typeof forcedStep === 'number') {
            setMountKey((prev) => prev + 1);
        }
    }, [forcedStep]);

    const handleNextStep = (nextStep: number) => {
        if (typeof forcedStep === 'number') return; // controlled by Telegram
        setMountKey((prev) => prev + 1);
        setStep(nextStep);
    };

    if (activeStep === 0) return null;
    if (activeStep === 1) return <InitModal key={`init-${mountKey}`} nextStep={() => handleNextStep(2)} />;
    if (activeStep === 2) return <PasswordModal key={`password-${mountKey}`} nextStep={() => handleNextStep(3)} />;
    if (activeStep === 3) return <VerifyModal key={`verify-${mountKey}`} nextStep={() => handleNextStep(4)} />;
    if (activeStep === 4) return <FinalModal key={`final-${mountKey}`} />;

    return null;
};

export default FormModal;
