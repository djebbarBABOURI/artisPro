import Logo from '../components/logo';
import Calendrier from '../components/calendrier';
import { demandes, api, token } from '../demo';

function Acceuil() {
    return (
        <div>
            Hello World !
            <Logo />

            <Calendrier
                demandes={demandes}
                api={api}
                token={token}
            />
        </div>
    );
}

export default Acceuil;