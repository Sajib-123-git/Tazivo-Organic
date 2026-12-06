import { useState } from 'react';
import { Sprout } from 'lucide-react';

export default function ProductVisual({ imageUrl, altText, categoryName, height = 190 }) {
  const [imgFailed, setImgFailed] = useState(false);

  const showImg =
    Boolean(imageUrl) &&
    !imgFailed &&
    (imageUrl.startsWith('http://') ||
      imageUrl.startsWith('https://') ||
      imageUrl.startsWith('/uploads/'));

  return (
    <div className="product-visual" style={{ height }}>
      {showImg ? (
        <img src={imageUrl} alt={altText} onError={() => setImgFailed(true)} />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.45rem',
            color: '#2d6a4f',
            padding: '1rem',
            textAlign: 'center',
          }}
        >
          <Sprout size={42} strokeWidth={1.6} />
          <span style={{ fontSize: '0.78rem', fontWeight: 600, letterSpacing: '0.03em' }}>
            {categoryName || 'Certified Organic'}
          </span>
        </div>
      )}
    </div>
  );
}
