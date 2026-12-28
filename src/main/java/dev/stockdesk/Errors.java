package dev.stockdesk;

import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
class Errors {
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String,String> missing() { return Map.of("message","Record not found. Refresh the list."); }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalid(MethodArgumentNotValidException e) {
        var field = e.getBindingResult().getFieldError();
        return Map.of("message",field == null ? "Invalid input." : field.getField()+" "+field.getDefaultMessage());
    }

    @ExceptionHandler({IllegalArgumentException.class, DataIntegrityViolationException.class, ArithmeticException.class})
    @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflict(Exception error) {
        String message = error instanceof IllegalArgumentException ? error.getMessage()
            : "Check for duplicate entries, excessive stock or a record still in use.";
        return Map.of("message", message);
    }
}
