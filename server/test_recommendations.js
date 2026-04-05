require('dotenv').config();
const { getRecommendedBundles, getRelatedPujas, getAIAdvice } = require('./src/services/recommendation.service');

async function testFallbacks() {
  console.log('--- Testing Recommendation Fallbacks ---');
  
  // 1. Test Bundles Fallback (using a non-existent order ID)
  console.log('\n1. Testing Bundles Fallback:');
  const bundles = await getRecommendedBundles('00000000-0000-0000-0000-000000000000');
  console.log('Result:', JSON.stringify(bundles.map(b => b.bundle_name)));
  if (bundles.length > 0) console.log('✓ Success: Fallback bundles returned');
  else console.log('✗ Failure: No bundles returned');

  // 2. Test Related Pujas Fallback (using an unknown puja type)
  console.log('\n2. Testing Related Pujas Fallback:');
  const related = await getRelatedPujas('Super Rare Unknown Puja');
  console.log('Result:', JSON.stringify(related.map(r => r.recommended_puja)));
  if (related.length > 0) console.log('✓ Success: Fallback related pujas returned');
  else console.log('✗ Failure: No related pujas returned');

  process.exit(0);
}

testFallbacks().catch(err => {
  console.error(err);
  process.exit(1);
});
