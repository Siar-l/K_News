const authRoutes = require('./routes/authRoutes');

console.log('Type of authRoutes:', typeof authRoutes);
console.log('authRoutes:', authRoutes);
console.log('authRoutes constructor:', authRoutes.constructor.name);

if (typeof authRoutes === 'function') {
    console.log('✓ authRoutes is a function (correct)');
} else {
    console.log('✗ authRoutes is NOT a function (error!)');
}
