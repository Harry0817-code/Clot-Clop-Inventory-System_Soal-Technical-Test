import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { login } from '../utils/network-data';
import { useAuth } from '../hooks/useAuth.js';
import FormLogin from '../components/FormLogin';
import CreateDemoAccount from '../components/CreateDemoAccount';

function LoginPage(props) {
  const [isFormDisabled, setIsFormDisabled] = useState(true);
  const { setAuthedUser, setLoading } = props;
  const { fetchUser } = useAuth();
  const methods = useForm({
    defaultValues: {
      email: '',
      password: ''
    }
  });
  const navigate = useNavigate();

  const handlerLogin = async (dataUserLogin) => {
    setLoading(true);

    const { email, password } = dataUserLogin;
    const { error, data } = await login(email, password);

    if (error) {
      setLoading(false);
      return;
    }
    
    setAuthedUser(prev => ({ ...prev, ...data.dataUser }));
    navigate('/');
    await fetchUser();
    setLoading(false);
  }

  return (
    <section className='container-login'>
      <div className="form-login">
        <div className="caption-login">
          <h3>Masuk Akun</h3>
          <p className="caption-login-subtitle">Masuk untuk mengakses sistem inventaris Clot-Clop</p>
        </div>

        <FormProvider {...methods}>
          <CreateDemoAccount onDemoLockChange={setIsFormDisabled} />
          <div className="login-demo-divider">
          </div>
          <FormLogin disabled={isFormDisabled} handlerLogin={methods.handleSubmit(handlerLogin)}/>
        </FormProvider>
      </div>
    </section>
  );
}

export default LoginPage;