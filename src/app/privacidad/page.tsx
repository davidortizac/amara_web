import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { BUSINESS, LEGAL } from "@/content/business";

export const metadata: Metadata = {
  title: "Política de tratamiento de datos",
  alternates: { canonical: "/privacidad" },
  description: "Cómo AMARA Spa recolecta, usa y protege tus datos personales, conforme a la Ley 1581 de 2012.",
};

export default function PrivacidadPage() {
  return (
    <LegalPage eyebrow="Protección de datos" title="Política de tratamiento de datos personales" updated={LEGAL.lastUpdated}>
      <p>
        En {BUSINESS.name} cuidamos tu información con el mismo esmero con el que te cuidamos a ti. Esta política explica
        cómo tratamos tus datos personales, conforme a la Ley Estatutaria 1581 de 2012, el Decreto 1377 de 2013 (compilado en
        el Decreto 1074 de 2015) y demás normas colombianas sobre protección de datos.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <ul>
        <li><strong>Razón social:</strong> {LEGAL.companyName}</li>
        <li><strong>NIT:</strong> {LEGAL.taxId}</li>
        <li><strong>Domicilio:</strong> {BUSINESS.address}</li>
        <li><strong>Teléfono / WhatsApp para asuntos de datos personales:</strong> {BUSINESS.phoneDisplay}</li>
        <li><strong>Correo electrónico:</strong> <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></li>
      </ul>

      <h2>2. Datos que recolectamos</h2>
      <ul>
        <li><strong>Datos de identificación y contacto:</strong> nombre, correo electrónico y número de celular, cuando reservas una cita.</li>
        <li><strong>Datos de la reserva:</strong> servicios, fecha, hora, profesional asignado, código de reserva e historial de cambios, cancelaciones y asistencia.</li>
        <li>
          <strong>Datos sensibles de salud (opcionales):</strong> información que decidas contarnos en las notas de la reserva,
          como alergias, lesiones, embarazo o medicamentos.
        </li>
        <li><strong>Conversaciones con el asistente virtual:</strong> los mensajes que escribas en el chat.</li>
        <li><strong>Datos técnicos:</strong> dirección IP y datos de navegación necesarios para la seguridad del sitio.</li>
      </ul>

      <h2>3. Finalidades</h2>
      <ul>
        <li>Agendar, confirmar, reprogramar y cancelar tus citas, y enviarte la confirmación, los avisos y los recordatorios de tu cita por correo y WhatsApp.</li>
        <li>Adaptar el servicio a tus condiciones de salud y cuidar tu bienestar durante la sesión.</li>
        <li>Responder tus preguntas por el chat, WhatsApp, correo o teléfono.</li>
        <li>Emitir la factura electrónica cuando la solicites.</li>
        <li>Proteger el sitio contra fraudes, abusos y ataques informáticos.</li>
        <li>Enviarte novedades y promociones, solo si lo autorizas de forma independiente.</li>
      </ul>

      <h2>4. Datos sensibles</h2>
      <p>
        Los datos de salud son sensibles. Suministrarlos es <strong>facultativo</strong>: no estás obligada ni obligado a
        entregarlos y puedes reservar sin ellos. Solo los guardamos si marcas la autorización expresa en el formulario, y los
        usamos únicamente para adaptar tu servicio. No los compartimos con fines comerciales.
      </p>

      <h2>5. Asistente virtual con inteligencia artificial</h2>
      <p>
        El chat funciona con un proveedor de inteligencia artificial que procesa tus mensajes para generar las respuestas.
        Te recomendamos no escribir en el chat datos sensibles ni información de pago. Las respuestas del asistente son
        orientativas y no reemplazan la valoración de nuestro equipo ni de un profesional de la salud.
      </p>

      <h2>6. Encargados y transferencia internacional</h2>
      <p>
        Para prestar el servicio usamos proveedores tecnológicos que actúan como encargados del tratamiento y pueden
        almacenar información fuera de Colombia, con estándares de seguridad adecuados: el servicio de calendario donde se
        registran las citas (Google o Microsoft), la infraestructura de alojamiento, seguridad y medición de visitas del sitio (Cloudflare), el servicio que entrega los recordatorios por WhatsApp (Meta) y el
        proveedor de inteligencia artificial del asistente. Al aceptar esta política autorizas dicha transmisión para las
        finalidades aquí descritas.
      </p>

      <h2>7. Tus derechos</h2>
      <p>Como titular de los datos puedes:</p>
      <ul>
        <li>Conocer, actualizar y rectificar tus datos personales.</li>
        <li>Solicitar prueba de la autorización que nos otorgaste.</li>
        <li>Ser informada o informado sobre el uso que les damos.</li>
        <li>Revocar la autorización y solicitar la supresión de tus datos, cuando no exista un deber legal o contractual de conservarlos.</li>
        <li>Acceder gratuitamente a tus datos.</li>
        <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
      </ul>

      <h2>8. Cómo ejercer tus derechos</h2>
      <p>
        Escríbenos a <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> o al WhatsApp <strong>{BUSINESS.phoneDisplay}</strong> indicando tu nombre, el medio de contacto y tu solicitud.
      </p>
      <ul>
        <li><strong>Consultas:</strong> se responden en máximo 10 días hábiles, prorrogables por 5 días hábiles más.</li>
        <li><strong>Reclamos</strong> (corrección, actualización, supresión o revocatoria): se atienden en máximo 15 días hábiles, prorrogables por 8 días hábiles más.</li>
      </ul>

      <h2>9. Conservación y seguridad</h2>
      <p>
        Conservamos tus datos durante el tiempo necesario para las finalidades descritas y para cumplir obligaciones legales,
        contables y tributarias. Aplicamos medidas técnicas y administrativas razonables: conexión cifrada (HTTPS), acceso
        restringido, enlaces de gestión firmados y protección contra accesos automatizados. El historial de cambios,
        cancelaciones y asistencia se borra a los 12 meses.
      </p>

      <h2>10. Menores de edad</h2>
      <p>Nuestros servicios están dirigidos a mayores de 18 años. Los datos de menores solo se tratan con autorización de su representante legal.</p>

      <h2>11. Vigencia y cambios</h2>
      <p>
        Esta política rige desde su publicación. Si la modificamos de forma sustancial, lo informaremos en este sitio.
      </p>
    </LegalPage>
  );
}
