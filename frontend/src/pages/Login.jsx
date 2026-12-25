import AccountForm from '../components/AccountForm';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  return <AccountForm authenticate={({ email, password }) => login(email, password)} />;
}
