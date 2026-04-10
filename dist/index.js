export default function astroPlug(options = {}) {
    const { enabled = true } = options;
    return {
        name: 'astro-plug',
        hooks: {
            'astro:config:setup': async ({ config, injectScript, addRenderer, logger }) => {
                if (!enabled) {
                    logger.info('astro-plug is disabled');
                    return;
                }
                logger.info('astro-plug integration setup');
                // Add your integration logic here
                // Example: injectScript('page', `console.log('astro-plug loaded')`);
            },
            'astro:build:done': async ({ dir, logger }) => {
                logger.info('astro-plug: build completed');
            },
        },
    };
}
