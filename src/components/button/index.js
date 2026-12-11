"use client";
import React from 'react';
import { motion } from 'framer-motion';
import styles from './button.module.scss';
import classNames from 'classnames';

export default function Button({ text, icon, iconPosition = "right", onClick, btnmd, type = "button", disabled = false, fullWidth = false }) {
    const renderIcon = () => {
        if (!icon) return null;
        if (typeof icon === 'string') {
            return <img src={icon} alt={text} />;
        }
        if (React.isValidElement(icon)) {
            return icon;
        }
        if (typeof icon === 'function') {
            const IconComponent = icon;
            return <IconComponent />;
        }
        return null;
    };

    return (
        <div className={classNames(styles.button, btnmd ? styles.btnmd : "", fullWidth ? styles.fullWidth : "")}>
            <motion.button
                type={type}
                onClick={disabled ? undefined : onClick}
                disabled={disabled}
                aria-label={text}
                whileHover={disabled ? undefined : "hover"}
                whileTap={disabled ? undefined : "tap"}
                initial="rest"
                variants={disabled ? undefined : {
                    rest: { scale: 1, boxShadow: "0 2px 2px 0 rgba(255, 255, 255, 0.26) inset, 0 6px 14px 0 rgba(107, 177, 224, 0.80) inset, 0 4px 16px rgba(0, 183, 255, 0.25)" },
                    hover: {
                        scale: 1.04,
                        boxShadow: "0 2px 2px 0 rgba(255, 255, 255, 0.34) inset, 0 6px 18px 0 rgba(107, 197, 224, 0.95) inset, 0 0 26px rgba(0, 183, 255, 0.55)",
                        transition: { type: "spring", stiffness: 400, damping: 15 }
                    },
                    tap: {
                        scale: 0.96,
                        transition: { duration: 0.1 }
                    }
                }}
            >
                {icon && iconPosition === "left" && (
                    <motion.span
                        className={styles.iconWrapper}
                        variants={{
                            rest: { x: 0 },
                            hover: { x: -3, transition: { type: "spring", stiffness: 400, damping: 15 } }
                        }}
                    >
                        {renderIcon()}
                    </motion.span>
                )}
                <span className={styles.btnText}>{text}</span>
                {icon && iconPosition !== "left" && (
                    <motion.span
                        className={styles.iconWrapper}
                        variants={{
                            rest: { x: 0 },
                            hover: { x: 4, transition: { type: "spring", stiffness: 400, damping: 15 } }
                        }}
                    >
                        {renderIcon()}
                    </motion.span>
                )}
            </motion.button>
        </div>
    );
}
