'use client'
import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion';
import styles from './enquirySection.module.scss';
import { toast } from '@/components/toast';
import CollaborationIcon from '@/icons/collaborationIcons';
import { COUNTRIES } from '@/rendering/contactUs/contactData';
import { submitCollaborationEnquiry, validateCollaborationEnquiry } from '@/services/collaborationService';
import { COLLABORATION_TYPES, TRADING_PLATFORMS, ENQUIRY_SECTION_ID } from '../collaborationData';
import { staggerContainer, fadeSlideUp, buttonHover, buttonTap, VIEWPORT } from '../motionVariants';

const INITIAL_FORM = {
    name: '',
    email: '',
    phone: '',
    country: '',
    company: '',
    collaborationType: '',
    platform: '',
    description: '',
};

export default function EnquirySection({ selectedType }) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    // Preselect the collaboration type chosen from a CTA elsewhere on the page.
    useEffect(() => {
        if (selectedType?.value) {
            setForm((prev) => ({ ...prev, collaborationType: selectedType.value }));
            setIsSubmitted(false);
        }
    }, [selectedType]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const error = validateCollaborationEnquiry(form);
        if (error) {
            toast.error(error);
            return;
        }

        setIsSubmitting(true);
        try {
            await submitCollaborationEnquiry(form);
            setIsSubmitted(true);
            setForm(INITIAL_FORM);
            toast.success('Your collaboration request has been submitted. Our team will contact you shortly.');
        } catch (err) {
            console.error('Collaboration enquiry submission failed:', err);
            toast.error(err.message || 'Unable to submit your request right now. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className={styles.enquirySection} id={ENQUIRY_SECTION_ID}>
            <div className='container-lg'>
                <div className={styles.grid}>
                    <motion.div className={styles.intro} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                        <motion.span className={styles.eyebrow} variants={fadeSlideUp}>Collaboration Enquiry</motion.span>
                        <motion.h2 variants={fadeSlideUp}>
                            Let&apos;s Build <span>Something Together.</span>
                        </motion.h2>
                        <motion.p variants={fadeSlideUp}>Have an idea, a trading strategy or a business opportunity?</motion.p>
                        <motion.p variants={fadeSlideUp}>
                            Tell us what you are looking for, and our team will get in touch to discuss the right collaboration model.
                        </motion.p>
                        <motion.ul className={styles.typeList} variants={fadeSlideUp}>
                            {COLLABORATION_TYPES.slice(0, 4).map((type) => (
                                <li key={type}>
                                    <span className={styles.check}><CollaborationIcon name="check" size={14} /></span>
                                    {type}
                                </li>
                            ))}
                        </motion.ul>
                    </motion.div>

                    <motion.div className={styles.formCard} variants={fadeSlideUp} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                        <AnimatePresence mode="wait">
                            {isSubmitted ? (
                                <motion.div key="success" className={styles.success} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                                    <span className={styles.successIcon}><CollaborationIcon name="check" size={28} /></span>
                                    <h3>Request Submitted</h3>
                                    <p>Thank you for your interest. Our team will review your request and get in touch to discuss the next steps.</p>
                                    <div className={styles.actions}>
                                        <button type="button" className={styles.fill} onClick={() => setIsSubmitted(false)}>
                                            Submit Another Request
                                        </button>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.form key="form" onSubmit={handleSubmit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                    <div className={styles.fields}>
                                        <label className={styles.field}>
                                            <span>Full Name *</span>
                                            <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Enter your full name" autoComplete="name" />
                                        </label>
                                        <label className={styles.field}>
                                            <span>Email Address *</span>
                                            <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" />
                                        </label>
                                        <label className={styles.field}>
                                            <span>Phone Number / WhatsApp *</span>
                                            <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+1 234 567 890" autoComplete="tel" />
                                        </label>
                                        <label className={styles.field}>
                                            <span>Country *</span>
                                            <select name="country" value={form.country} onChange={handleChange}>
                                                <option value="">Select your country</option>
                                                {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </label>
                                        <label className={styles.field}>
                                            <span>Company / Business Name <em>(Optional)</em></span>
                                            <input type="text" name="company" value={form.company} onChange={handleChange} placeholder="Your company or brand" autoComplete="organization" />
                                        </label>
                                        <label className={styles.field}>
                                            <span>Collaboration Type *</span>
                                            <select name="collaborationType" value={form.collaborationType} onChange={handleChange}>
                                                <option value="">Select collaboration type</option>
                                                {COLLABORATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                            </select>
                                        </label>
                                        <label className={styles.field}>
                                            <span>Trading Platform <em>(Optional)</em></span>
                                            <select name="platform" value={form.platform} onChange={handleChange}>
                                                <option value="">Select platform</option>
                                                {TRADING_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                                            </select>
                                        </label>
                                        <label className={`${styles.field} ${styles.full}`}>
                                            <span>Brief Description of Your Requirements *</span>
                                            <textarea name="description" rows={5} value={form.description} onChange={handleChange} placeholder="Tell us about your strategy, business model or partnership proposal" />
                                        </label>
                                    </div>
                                    <div className={styles.actions}>
                                        <motion.button type="submit" disabled={isSubmitting} whileHover={isSubmitting ? undefined : buttonHover} whileTap={buttonTap}>
                                            {isSubmitting ? 'Submitting...' : 'Submit Collaboration Request'}
                                        </motion.button>
                                    </div>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>
            </div>
        </section>
    )
}
