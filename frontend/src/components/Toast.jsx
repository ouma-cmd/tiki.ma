import React from 'react';
import { useSelector } from 'react-redux';
import { selectToast } from '../store/slices/toastSlice';

export const Toast = () => {
  const { message, visible } = useSelector(selectToast);

  return (
    <div id="toast" className={visible ? 'on' : ''}>
      {message}
    </div>
  );
};

export default Toast;
