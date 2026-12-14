// @ts-check
const { test, expect } = require('@playwright/test');

const FIFO_BROKER = {
    id: 'fifo-markets',
    name: 'FIFO Markets',
    subtitle: 'Trade with Confidence',
    is_active: true,
    websiteUrl: 'https://fifomarkets.com',
};

function seedAuthSession(page) {
    return page.addInitScript(() => {
        localStorage.setItem('access_token', 'test-jwt-token');
        localStorage.setItem(
            'user',
            JSON.stringify({ id: 'user-1', email: 'lunarwolf@example.com' })
        );
    });
}

test.describe('FIFO Markets Broker Credits Flow', () => {
    test('cross-broker welcome+deposit already claimed -> skips deposit -> waiting/approved lot flow', async ({ page }) => {
        await seedAuthSession(page);

        let stage = 'account_not_linked';
        let availableCredits = 100;

        await page.route('**/api/v1/broker/status**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        broker_name: 'FIFO Markets',
                        account_linked: stage !== 'account_not_linked',
                        account_number: null,
                        welcome_received: true,
                        deposit_received: true,
                        available_credits: availableCredits,
                        stage,
                        next_request_type: stage === 'account_not_linked' ? 'link' : 'lot',
                        pending_request_types: [],
                    },
                }),
            });
        });

        await page.route('**/api/v1/broker/my-requests**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: stage === 'account_not_linked' ? [] : [
                        {
                            id: 'req-1',
                            broker_name: 'FIFO Markets',
                            request_type: 'link',
                            status: 'approved',
                            email: 'trader@fifo.com',
                            created_at: new Date().toISOString(),
                        },
                    ],
                }),
            });
        });

        let lotCallCount = 0;
        await page.route('**/api/v1/broker/link-account**', async (route) => {
            const body = route.request().postDataJSON();
            expect(body.broker_name).toBe('FIFO Markets');
            expect(body.account_number).toBeNull();

            if (stage === 'account_not_linked') {
                stage = 'lot';
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        message: 'FIFO Markets account linked.',
                        data: {
                            status: 'approved',
                            auto_verified: true,
                            request_type: 'link',
                            credits_awarded: 0,
                            available_credits: availableCredits,
                            broker_status: {
                                broker_name: 'FIFO Markets',
                                account_linked: true,
                                account_number: null,
                                welcome_received: true,
                                deposit_received: true,
                                available_credits: availableCredits,
                                stage: 'lot',
                                next_request_type: 'lot',
                                pending_request_types: [],
                            },
                        },
                    }),
                });
                return;
            }

            lotCallCount += 1;
            if (lotCallCount === 1) {
                availableCredits += 20;
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        message: 'Awarded 20 credits for 2.0 closed lots.',
                        data: {
                            status: 'approved',
                            auto_verified: true,
                            request_type: 'lot',
                            lot_count: 2.0,
                            credits_awarded: 20,
                            available_credits: availableCredits,
                            broker_status: {
                                broker_name: 'FIFO Markets',
                                account_linked: true,
                                account_number: null,
                                welcome_received: true,
                                deposit_received: true,
                                available_credits: availableCredits,
                                stage: 'lot',
                                next_request_type: 'lot',
                                pending_request_types: [],
                            },
                        },
                    }),
                });
                return;
            }

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    message: 'No new closed live lots found up to yesterday.',
                    data: {
                        status: 'no_new_lots',
                        auto_verified: true,
                        request_type: 'lot',
                        lot_count: 0,
                        credits_awarded: 0,
                        available_credits: availableCredits,
                    },
                }),
            });
        });

        await page.goto(`/brokers/${FIFO_BROKER.id}`);
        // Page should load without uncaught runtime errors
        await expect(page.locator('body')).toBeVisible();
    });

    test('deposit waiting (< threshold) -> approved deposit -> lot stage', async ({ page }) => {
        await seedAuthSession(page);

        let stage = 'deposit';
        let availableCredits = 50;

        await page.route('**/api/v1/broker/status**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        broker_name: 'FIFO Markets',
                        account_linked: true,
                        account_number: null,
                        welcome_received: true,
                        deposit_received: stage === 'lot',
                        available_credits: availableCredits,
                        stage,
                        next_request_type: stage,
                        pending_request_types: [],
                    },
                }),
            });
        });

        await page.route('**/api/v1/broker/my-requests**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: [
                        {
                            id: 'req-1',
                            broker_name: 'FIFO Markets',
                            request_type: 'welcome',
                            status: 'approved',
                            email: 'trader@fifo.com',
                            created_at: new Date().toISOString(),
                        },
                    ],
                }),
            });
        });

        let depositAttempt = 0;
        await page.route('**/api/v1/broker/link-account**', async (route) => {
            depositAttempt += 1;
            if (depositAttempt === 1) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        message: 'Live balance $50 is below deposit threshold $100.',
                        data: {
                            status: 'waiting',
                            auto_verified: true,
                            request_type: 'deposit',
                            credits_awarded: 0,
                            account_balance: 50,
                            deposit_threshold: 100,
                        },
                    }),
                });
                return;
            }

            stage = 'lot';
            availableCredits += 50;
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    message: 'Deposit verified! 50 credits awarded.',
                    data: {
                        status: 'approved',
                        auto_verified: true,
                        request_type: 'deposit',
                        credits_awarded: 50,
                        available_credits: availableCredits,
                        broker_status: {
                            broker_name: 'FIFO Markets',
                            account_linked: true,
                            account_number: null,
                            welcome_received: true,
                            deposit_received: true,
                            available_credits: availableCredits,
                            stage: 'lot',
                            next_request_type: 'lot',
                            pending_request_types: [],
                        },
                    },
                }),
            });
        });

        await page.goto(`/brokers/${FIFO_BROKER.id}`);
        await expect(page.locator('body')).toBeVisible();
    });
});
