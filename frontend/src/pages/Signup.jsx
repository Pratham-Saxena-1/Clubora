import { GraduationCap, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import AccountForm from '../components/AccountForm';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { signup } = useAuth();
  const [searchParams] = useSearchParams();
  const queryRole = /^host$/i.test(searchParams.get('role') || '') ? 'Host' : 'Student';

  return (
    <AccountForm creating authenticate={({ name, email, password, role }) => signup(name, email, password, role)}>
        <fieldset key={queryRole} className="account__roles">
          <legend>Account type</legend>
          <label>
            <input
              type="radio"
              name="role"
              value="Student"
              defaultChecked={queryRole === 'Student'}
            />
            <GraduationCap size={19} />Student
          </label>
          <label>
            <input
              type="radio"
              name="role"
              value="Host"
              defaultChecked={queryRole === 'Host'}
            />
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
