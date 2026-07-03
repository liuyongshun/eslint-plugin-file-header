import aiContextHeader from '../../lib/index.js';

export default [
    {
        files: ['tests/integration/samples/**/*.{js,ts}'],
        ...aiContextHeader.configs['flat/recommended-vue'],
    },
];
