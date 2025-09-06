const allowedDomains = new Set([
  'amazon.com','amazon.co.uk','amazon.de','amazon.fr','amazon.it','amazon.es','amazon.ca','amazon.com.au','amazon.co.jp'
]);

exports.handler = async (event) => {
  const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' };

  try {
    const params = event.queryStringParameters || {};
    const q = (params.q || '').trim();
    const domain = (params.domain || 'amazon.com').trim();
    const sort = (params.sort || '').trim();
    if(!q) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing q' }) };
    if(!allowedDomains.has(domain)) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Bad domain' }) };

    const apiKey = process.env.SERPAPI_KEY;
    if(!apiKey) return { statusCode: 500, headers, body: JSON.stringify({ error: 'Missing SERPAPI_KEY env' }) };

    const url = new URL('https://serpapi.com/search.json');
    url.searchParams.set('engine', 'amazon');
    url.searchParams.set('q', q);
    url.searchParams.set('amazon_domain', domain);
    url.searchParams.set('api_key', apiKey);
    if (sort) url.searchParams.set('sort_by', sort);

    const res = await fetch(url, { headers: { 'User-Agent': 'netlify-function' } });
    if(!res.ok) {
      const text = await res.text();
      return { statusCode: res.status, headers, body: JSON.stringify({ error:'Upstream', details:text.slice(0,500) }) };
    }
    const data = await res.json();
    const items = (data.organic_results || []).slice(0, 20).map(x => ({
      title: x.title || '',
      price: x.price ? String(x.price) : (x.price_str || ''),
      rating: x.rating ? String(x.rating) : null,
      reviews: x.reviews_count || x.rating_count || null,
      link: x.link || x.product_link || ''
    })).filter(x => x.title && x.link);

    return { statusCode: 200, headers, body: JSON.stringify({ items }) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Unhandled', message: String(err) }) };
  }
};
