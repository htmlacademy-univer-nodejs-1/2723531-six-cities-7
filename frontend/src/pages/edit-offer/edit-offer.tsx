import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

import Spinner from '../../components/spinner/spinner';
import OfferForm from '../../components/offer-form/offer-form';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { editOffer, fetchOffer } from '../../store/action';
import { getIsOfferLoading, getOffer } from '../../store/site-data/selectors';
import { Offer } from '../../types/types';

const EditOffer = (): JSX.Element | null => {
  const params = useParams();
  const dispatch = useAppDispatch();
  const [isSubmitting, setSubmitting] = useState(false);
  const isOfferLoading = useAppSelector(getIsOfferLoading);
  const offer = useAppSelector(getOffer);

  useEffect(() => {
    const { id } = params;
    if (id) {
      dispatch(fetchOffer(id));
    }
  }, [params, dispatch]);

  if (isOfferLoading) {
    return <Spinner />;
  }

  if (!offer) {
    return null;
  }

  const handleFormSubmit = (offerData: Offer) => {
    if (isSubmitting) { return; }
    setSubmitting(true);
    dispatch(editOffer(offerData)).unwrap().catch(() => undefined).finally(() => setSubmitting(false));
  };

  return (
    <main className="page__main">
      <div className="container">
        <section>
          <h1>Edit offer</h1>
          <OfferForm offer={offer} onSubmit={handleFormSubmit} isSubmitting={isSubmitting} />
        </section>
      </div>
    </main>
  );
};

export default EditOffer;
