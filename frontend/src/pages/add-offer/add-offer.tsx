import { useState } from 'react';
import { NewOffer } from '../../types/types';
import { CITIES, CityLocation } from '../../const';
import OfferForm from '../../components/offer-form/offer-form';
import { useAppDispatch } from '../../hooks';
import { postOffer } from '../../store/action';

const emptyOffer: NewOffer = {
  title: '',
  description: '',
  city: { name: CITIES[0], location: CityLocation[CITIES[0]] },
  previewImage: '',
  images: Array(6).fill(''),
  isPremium: false,
  type: 'apartment',
  bedrooms: 1,
  maxAdults: 1,
  price: 100,
  goods: [],
  location: CityLocation[CITIES[0]],
};

const AddOffer = (): JSX.Element | null => {
  const dispatch = useAppDispatch();
  const [isSubmitting, setSubmitting] = useState(false);

  const handleFormSubmit = (offerData: NewOffer) => {
    if (isSubmitting) { return; }
    setSubmitting(true);
    dispatch(postOffer(offerData)).unwrap().catch(() => undefined).finally(() => setSubmitting(false));
  };

  return (
    <main className="page__main">
      <div className="container">
        <section>
          <h1>Add new offer</h1>
          <OfferForm offer={emptyOffer} onSubmit={handleFormSubmit} isSubmitting={isSubmitting} />
        </section>
      </div>
    </main>
  );};

export default AddOffer;
