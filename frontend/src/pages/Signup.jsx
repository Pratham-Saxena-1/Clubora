import { GraduationCap, Users } from 'lucide-react';
import AccountForm from '../components/AccountForm';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { signup } = useAuth();

  return (
    <AccountForm creating authenticate={({ name, email, password, role }) => signup(name, email, password, role)}>
      <fieldset className="account__roles">
        <legend>Account type</legend>
        <label>
          <input type="radio" name="role" value="Student" defaultChecked />
          <GraduationCap size={19} />Student
        </label>
        <label>
          <input type="radio" name="role" value="Host" />
          <Users size={18} />Club host
        </label>
      </fieldset>
      <div>
        <label htmlFor="account-name">Full name</label>
        <div className="account__input">
          <input id="account-name" type="text" name="name" autoComplete="name"
            placeholder="Enter your full name" required />
        </div>
      </div>
    </AccountForm>
  );
}
