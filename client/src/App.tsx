import { Box, Container } from "@mui/material";
import { useState } from "react";
import { DateRangeForm } from "./DateRangeForm";

function App() {

    return (
        <Box sx={{ height: "100vh", boxSizing: "border-box", "*": { boxSizing: "border-box" } }}>
            <Container>
              <DateRangeForm />
            </Container>
        </Box>
    );
}

export default App;
