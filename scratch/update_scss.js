const fs = require('fs');
let s = fs.readFileSync('src/rendering/affiliate/styles/_affiliateCore.scss', 'utf8');

// Replace .tierPerksGrid with new slab & eligibility styles inside .tierBoxCard
const oldBlock = `            .tierPerksGrid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;

                @include respond-to('sm') {
                    grid-template-columns: 1fr;
                }

                .perkCard {
                    background: rgba(255, 255, 255, 0.025);
                    border: none;
                    border-radius: 12px;
                    padding: 14px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;

                    .perkTitle {
                        font-size: 13px;
                        font-weight: 700;
                        color: #FFFFFF;
                        font-family: "Euclid-Bold", sans-serif;
                    }

                    ul {
                        list-style: none;
                        padding: 0;
                        margin: 0;
                        display: flex;
                        flex-direction: column;
                        gap: 8px;

                        li {
                            display: flex;
                            align-items: flex-start;
                            gap: 8px;
                            color: rgba(255, 255, 255, 0.7);
                            font-size: 12px;
                            line-height: 1.4;

                            .bulletIcon {
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #18C98B;
                                flex-shrink: 0;
                                margin-top: 1px;
                            }

                            .starBullet {
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: #F59E0B;
                                flex-shrink: 0;
                                margin-top: 1px;
                            }
                        }
                    }

                    &.currentPerk {
                        border: none;
                        background: rgba(24, 201, 139, 0.06);
                    }

                    &.vipPerk {
                        border: none;
                        background: rgba(245, 158, 11, 0.05);

                        .perkTitle {
                            color: #F59E0B;
                        }

                        li strong {
                            color: #F59E0B;
                        }
                    }
                }
            }`;

const newBlock = `            .rateInfoLeft {
                display: flex;
                flex-direction: column;
                gap: 2px;

                .rateLabel {
                    color: rgba(255, 255, 255, 0.6);
                    font-size: 12px;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .rateBigValue {
                    color: #18C98B;
                    font-size: 30px;
                    font-weight: 800;
                    font-family: "Euclid-Bold", sans-serif;
                    line-height: 1.1;
                }
            }

            .nextSlabNotice {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(24, 201, 139, 0.1);
                border: 1px solid rgba(24, 201, 139, 0.25);
                padding: 6px 14px;
                border-radius: 99px;
                font-size: 12px;
                color: #18C98B;
                font-weight: 600;
            }

            .eligibilityBanner {
                background: rgba(245, 158, 11, 0.08);
                border: 1px solid rgba(245, 158, 11, 0.25);
                border-radius: 12px;
                padding: 14px 16px;
                display: flex;
                flex-direction: column;
                gap: 8px;

                .eligibilityTop {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    font-size: 13px;
                    font-weight: 700;
                    color: #FFFFFF;

                    .eligibilityHeldBadge {
                        background: rgba(245, 158, 11, 0.18);
                        color: #F59E0B;
                        padding: 2px 8px;
                        border-radius: 99px;
                        font-size: 11px;
                        font-weight: 700;
                    }
                }

                .eligibilityNote {
                    color: rgba(255, 255, 255, 0.6);
                    font-size: 11.5px;
                    margin: 0;
                    line-height: 1.4;
                }
            }

            .slabSection {
                display: flex;
                flex-direction: column;
                gap: 10px;

                .slabSectionHeader {
                    color: #FFFFFF;
                    font-size: 13.5px;
                    font-weight: 700;
                }

                .slabTableWrap {
                    width: 100%;
                    border-radius: 10px;
                    overflow: hidden;
                    border: 1px solid rgba(255, 255, 255, 0.06);

                    .slabTable {
                        width: 100%;
                        border-collapse: collapse;

                        th {
                            background: rgba(255, 255, 255, 0.03);
                            padding: 8px 12px;
                            text-align: left;
                            font-size: 11.5px;
                            color: rgba(255, 255, 255, 0.5);
                            font-weight: 600;
                        }

                        td {
                            padding: 9px 12px;
                            font-size: 12px;
                            color: rgba(255, 255, 255, 0.85);
                            border-top: 1px solid rgba(255, 255, 255, 0.04);
                        }

                        .activeSlabRow {
                            background: rgba(24, 201, 139, 0.08);

                            td {
                                color: #18C98B;
                                font-weight: 700;
                            }
                        }

                        .currentSlabBadge {
                            background: #18C98B;
                            color: #040300;
                            padding: 1px 7px;
                            border-radius: 99px;
                            font-size: 10px;
                            font-weight: 700;
                        }

                        .inactiveSlabText {
                            color: rgba(255, 255, 255, 0.4);
                            font-size: 11px;
                        }
                    }
                }
            }`;

if (s.includes(oldBlock)) {
    s = s.replace(oldBlock, newBlock);
} else {
    // If CRLF differences, normalize
    const normS = s.replace(/\\r\\n/g, '\\n');
    const normOld = oldBlock.replace(/\\r\\n/g, '\\n');
    s = normS.replace(normOld, newBlock);
}

// Add FAQ Card styling right before the end of .overviewGrid
const faqStyle = `        /* FAQ & Help Section */
        .faqCard {
            grid-column: 1 / -1;
            background: #0B0E0D;
            border: none;
            border-radius: 18px;
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 16px;
            box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.03);

            h4 {
                color: #FFFFFF;
                font-size: 16px;
                font-weight: 700;
                margin: 0;
                font-family: "Euclid-Bold", sans-serif;
            }

            .faqGrid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                gap: 16px;

                .faqItem {
                    background: rgba(255, 255, 255, 0.02);
                    border: 1px solid rgba(255, 255, 255, 0.04);
                    border-radius: 12px;
                    padding: 14px 16px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;

                    strong {
                        color: #18C98B;
                        font-size: 13px;
                    }

                    p {
                        color: rgba(255, 255, 255, 0.65);
                        font-size: 12px;
                        margin: 0;
                        line-height: 1.5;
                    }
                }
            }
        }`;

s = s.replace('        /* Share Box Card */', faqStyle + '\n\n        /* Share Box Card */');

fs.writeFileSync('src/rendering/affiliate/styles/_affiliateCore.scss', s, 'utf8');
console.log('Successfully updated _affiliateCore.scss');

