import { useFormContext } from "react-hook-form";
import { Mail, Lock, ArrowRight } from 'lucide-react';

function FormLogin(props) {
  const { handlerLogin, disabled = false } = props;
  const { register } = useFormContext();

  return (
    <>
      <form onSubmit={handlerLogin} className='grup-input-login'>
        <div className="label-input-form-first">
          <label htmlFor="email">Email</label>
          <div className={`icon-input-login ${disabled ? 'is-disabled' : ''}`}>
            <Mail />
            <input
              type="text"
              id='email'
              placeholder='nama@gmail.com'
              disabled={disabled}
              {...register('email', { required: true })}
            />
          </div>
        </div>
        <div className="label-input-form">
          <label htmlFor="password">Password</label>
          <div className={`icon-input-login ${disabled ? 'is-disabled' : ''}`}>
            <Lock />
            <input
              type="password"
              id='password'
              placeholder='••••••••'
              disabled={disabled}
              {...register('password', { required: true })}
            />
          </div>
        </div>
        <button type='submit' disabled={disabled}>Masuk <ArrowRight /></button>
      </form>
    </>
  );
}

export default FormLogin;