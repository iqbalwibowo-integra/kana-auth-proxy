export default async function handler(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', 'https://kanafurniture.com');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { email, client_id, redirect_uri, nonce, state } = req.body;

        if (!email || !client_id || !redirect_uri || !nonce || !state) {
            return res.status(400).json({ error: 'Parameter tidak lengkap' });
        }

        // Build redirect_uri untuk dikirim ke Shopify
        const shopifyRedirectUri = `https://member.kanafurniture.com/authentication/oauth/authorize`
            + `?_cs=`
            + `&client_id=${client_id}`
            + `&locale=id`
            + `&nonce=${nonce}`
            + `&redirect_uri=${encodeURIComponent(redirect_uri)}`
            + `&response_type=code`
            + `&scope=openid+email+customer-account-api%3Afull`
            + `&state=${state}`;

        // POST ke Shopify dari server (tidak kena CORS)
        const response = await fetch('https://member.kanafurniture.com/authentication/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'https://member.kanafurniture.com',
            },
            body: JSON.stringify({
                email,
                client_id,
                redirect_uri: shopifyRedirectUri,
                step: 'email'
            })
        });

        const contentType = response.headers.get('content-type') || '';

        if (contentType.includes('application/json')) {
            const data = await response.json();
            return res.status(response.status).json(data);
        } else {
            // Shopify kadang return HTML redirect
            const text = await response.text();
            return res.status(200).json({
                success: true,
                message: 'OTP telah dikirim ke email kamu.',
                status: response.status,
                redirected: response.redirected,
                finalUrl: response.url
            });
        }

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Server error: ' + error.message });
    }
}